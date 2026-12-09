import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { EnlaceGeneradoDialog, urlParticipante } from "./EnlaceGeneradoDialog";
import type { EnlaceCreado } from "@/types/capacitaciones";

const ENLACE: EnlaceCreado = {
  enlace_id: "e1",
  token: "tok3n-de-prueba",
  expira_en: "2026-10-05T12:00:00Z",
  cupo_max: 25,
  curso: "Inducción SST",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("la ventana que muestra el token una sola vez", () => {
  it("pinta el velo fuera del contenido de página", () => {
    const { container } = render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);
    const dialogo = screen.getByRole("dialog");
    expect(container).not.toContainElement(dialogo);
    expect(dialogo.parentElement?.parentElement).toBe(document.body);
  });
  it("dice explícitamente que no se puede volver a ver", () => {
    // No es un detalle de redacción: el servidor guarda solo el SHA-256, así
    // que quien cierre sin copiar pierde el enlace de verdad. Callarlo
    // convertiría una decisión de diseño en una trampa.
    render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);

    const texto = document.body.textContent ?? "";
    expect(texto).toMatch(/no se puede volver a ver/i);
    expect(texto).toMatch(/se genera otro/i);
  });

  it("ya NO advierte de que la pantalla del participante falte", () => {
    // Lo advertía mientras `/c/:token` no existía. Con la vertical B entregada,
    // ese aviso pasó de proteger a mentir: decirle a alguien que no reparta un
    // enlace que funciona es tan dañino como dejarle repartir uno que no.
    render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);

    const textos = document.body.textContent ?? "";
    expect(textos).not.toMatch(/todavía no lo repartas/i);
    // Y la advertencia que SÍ sigue siendo cierta no se fue con ella.
    expect(textos).toMatch(/no se puede volver a ver/i);
  });

  it("el botón de cerrar obliga a afirmar que se copió", () => {
    // «Cerrar» se pulsa sin leer. «Ya lo copié» no.
    render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);

    expect(screen.getByRole("button", { name: /ya lo copié/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^cerrar$/i })).not.toBeInTheDocument();
  });

  it("copia la URL completa, no el token suelto", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);
    // `act` envolviendo el clic: copiar es asincrono y su `setState` de
    // confirmacion caia despues de terminar la prueba.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /copiar/i }));
    });

    expect(writeText).toHaveBeenCalledWith(urlParticipante("tok3n-de-prueba"));
    expect(screen.getByText(/enlace copiado al portapapeles/i)).toBeInTheDocument();
  });

  it("sigue sirviendo cuando el portapapeles no está disponible", async () => {
    // `navigator.clipboard` no existe fuera de contextos seguros. Un botón sin
    // efecto sería peor que ninguno, porque el token no se puede volver a pedir:
    // la alternativa selecciona el texto para copiarlo a mano.
    Object.assign(navigator, { clipboard: undefined });
    const select = vi.spyOn(HTMLInputElement.prototype, "select");

    render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /copiar/i }));

    await vi.waitFor(() => expect(select).toHaveBeenCalled());
    select.mockRestore();
  });

  it("no pinta nada cuando no hay enlace recién creado", () => {
    // El estado que la alimenta se limpia al cerrar. Si el componente pintara
    // igual, el token quedaría en el DOM despues de haberla cerrado.
    const { container } = render(<EnlaceGeneradoDialog enlace={null} alCerrar={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(/tok3n/)).not.toBeInTheDocument();
  });

  it("muestra el cupo y el vencimiento para que se reparta con criterio", () => {
    render(<EnlaceGeneradoDialog enlace={ENLACE} alCerrar={vi.fn()} />);
    expect(document.body.textContent).toMatch(/admite 25 personas/i);
    expect(document.body.textContent).toMatch(/vence el/i);
  });
});
