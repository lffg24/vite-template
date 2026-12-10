// src/features/contexto/ProveedorContexto.tsx
//
// La empresa activa de la sesión y la forma de cambiarla.
//
// Lo que hace —y, sobre todo, lo que NO hace:
//
// - El servidor es la única verdad. Aquí no se decide quién puede ver qué: se
//   pide la lista, se pide el cambio y se refleja lo que el servidor contestó.
// - Se monta SOLO en los layouts de los módulos que usan `get_empresa_activa`.
//   El psicosocial no lo monta y no sabe que existe.
// - Una carga por montaje, sin sondeo ni WebSocket. Dos pestañas se avisan por
//   `BroadcastChannel` (solo para la interfaz) y, si el aviso no llega, la
//   cabecera de aserción hace que el servidor las ponga en evidencia con un 409.
// - `epoch` sube con cada cambio. Los módulos se remontan con `key={epoch}`: las
//   respuestas en vuelo de la empresa anterior no pueden pintarse en la nueva
//   porque el componente que las esperaba ya no existe.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/AuthContext";
import {
  alRomperseContexto,
  fijarEmpresaActiva,
  type MotivoContextoRoto,
} from "./contextoEventos";
import {
  cambiarContexto,
  listarContextos,
  type ListaContextos,
} from "./contextoService";

export type AvisoContexto = MotivoContextoRoto | "otra-pestana" | null;

export interface Semilla {
  epoch: number;
  destinos: string[];
}

interface ValorContexto {
  fase: "cargando" | "listo" | "error";
  lista: ListaContextos | null;
  empresaId: string | null;
  epoch: number;
  cambiando: boolean;
  aviso: AvisoContexto;
  /** Menú de la empresa recién activada, para no pedirlo otra vez. */
  semilla: Semilla | null;
  cambiar: (empresaId: string) => Promise<boolean>;
  reparar: () => Promise<void>;
  recientes: string[];
}

const Contexto = createContext<ValorContexto | null>(null);
const CANAL = "abril360-contexto";
const MAX_RECIENTES = 3;

function claveRecientes(usuario: string | number | null): string {
  return `abril360.contexto.recientes.${usuario ?? "anon"}`;
}

function leerRecientes(clave: string): string[] {
  try {
    const crudo = localStorage.getItem(clave);
    const valor = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(valor) ? valor.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function ProveedorContexto({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  const clave = claveRecientes(userId ?? null);
  const [lista, setLista] = useState<ListaContextos | null>(null);
  const [fase, setFase] = useState<ValorContexto["fase"]>("cargando");
  const [epoch, setEpoch] = useState(0);
  const [cambiando, setCambiando] = useState(false);
  const [aviso, setAviso] = useState<AvisoContexto>(null);
  const [semilla, setSemilla] = useState<Semilla | null>(null);
  const [recientes, setRecientes] = useState<string[]>(() => leerRecientes(clave));
  const canal = useRef<BroadcastChannel | null>(null);
  const empresaRef = useRef<string | null>(null);
  const epochRef = useRef(0);

  const fijar = useCallback((datos: ListaContextos) => {
    empresaRef.current = datos.activo.empresa_id;
    fijarEmpresaActiva(datos.activo.empresa_id);
    setLista(datos);
  }, []);

  // Una carga por montaje. AbortController: si el layout se desmonta a mitad, la
  // respuesta tardía no escribe estado de un componente que ya no está.
  useEffect(() => {
    const controlador = new AbortController();
    setFase("cargando");
    listarContextos(undefined, controlador.signal)
      .then((datos) => {
        if (controlador.signal.aborted) return;
        fijar(datos);
        setFase("listo");
      })
      .catch(() => {
        if (!controlador.signal.aborted) setFase("error");
      });
    return () => {
      controlador.abort();
      fijarEmpresaActiva(null);
    };
  }, [fijar]);

  // Avisos del servidor (409 / 403 desde cualquier petición del módulo).
  useEffect(() => alRomperseContexto((motivo) => setAviso(motivo)), []);

  // Aviso entre pestañas: solo mejora la experiencia, nunca la seguridad.
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const bc = new BroadcastChannel(CANAL);
    canal.current = bc;
    bc.onmessage = (evento) => {
      const otra = evento.data?.empresaId;
      if (typeof otra === "string" && otra !== empresaRef.current) setAviso("otra-pestana");
    };
    return () => {
      bc.close();
      canal.current = null;
    };
  }, []);

  const cambiar = useCallback(
    async (empresaId: string): Promise<boolean> => {
      setCambiando(true);
      try {
        const res = await cambiarContexto(empresaId);
        empresaRef.current = res.empresa_id;
        fijarEmpresaActiva(res.empresa_id);
        setLista((previa) =>
          previa
            ? {
                ...previa,
                activo: { empresa_id: res.empresa_id, nombre: res.nombre },
                contexto_revocado: false,
              }
            : previa
        );
        const siguiente = [res.empresa_id, ...recientes.filter((id) => id !== res.empresa_id)].slice(
          0,
          MAX_RECIENTES
        );
        setRecientes(siguiente);
        try {
          localStorage.setItem(clave, JSON.stringify(siguiente));
        } catch {
          /* almacenamiento lleno o bloqueado: los recientes son una comodidad */
        }
        setAviso(null);
        const proximo = epochRef.current + 1;
        epochRef.current = proximo;
        setSemilla({ epoch: proximo, destinos: res.destinos });
        setEpoch(proximo);
        canal.current?.postMessage({ empresaId: res.empresa_id });
        return true;
      } catch {
        return false;
      } finally {
        setCambiando(false);
      }
    },
    [clave, recientes]
  );

  // Reparación tras un aviso. Revocado: se vuelve a la empresa propia (la cookie
  // sigue apuntando a la anulada hasta que el servidor la reemita). Desfasado u
  // otra pestaña: se adopta lo que el servidor dice que está activo ahora.
  const reparar = useCallback(async () => {
    try {
      const datos = await listarContextos();
      if (aviso === "revocado" || datos.contexto_revocado) {
        const propia = datos.items.find((i) => i.es_propia)?.empresa_id ?? datos.activo.empresa_id;
        await cambiar(propia);
        return;
      }
      fijar(datos);
      setAviso(null);
      epochRef.current += 1;
      setSemilla(null);
      setEpoch(epochRef.current);
    } catch {
      setFase("error");
    }
  }, [aviso, cambiar, fijar]);

  const valor = useMemo<ValorContexto>(
    () => ({
      fase,
      lista,
      empresaId: lista?.activo.empresa_id ?? null,
      epoch,
      cambiando,
      aviso,
      semilla,
      cambiar,
      reparar,
      recientes,
    }),
    [fase, lista, epoch, cambiando, aviso, semilla, cambiar, reparar, recientes]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useContexto(): ValorContexto {
  const valor = useContext(Contexto);
  if (valor === null) {
    throw new Error("useContexto fuera de ProveedorContexto: móntalo en el layout del módulo.");
  }
  return valor;
}

/** Para código compartido con módulos que no montan el proveedor (psicosocial). */
export function useContextoOpcional(): ValorContexto | null {
  return useContext(Contexto);
}
