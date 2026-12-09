// src/shared/ui/EditorDocumento.tsx
//
// El editor de texto de los documentos controlados.
//
// ## Por qué existe
//
// Un documento controlado necesita títulos, listas y tablas, pero no HTML libre.
// Tiptap (núcleo y extensiones MIT) guarda una ESTRUCTURA (JSON): se puede
// validar en el servidor, convertir a PDF y comparar entre versiones.
//
// Los «datos automáticos» (razón social, representante legal…) son un nodo
// propio e indivisible: se insertan, no se reescriben.

import { useEffect } from "react";
import { EditorContent, Node, useEditor, useEditorState, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Bold, Columns3, Heading, Italic, List, ListOrdered, Redo2, Rows3, Table2, Trash2, Underline, Undo2, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Desplegable } from "@/shared/ui/Desplegable";

export type ContenidoDocumento = JSONContent;

export type DatoAutomatico = { clave: string; etiqueta: string; valor: string };

const NodoDato = Node.create({
  name: "datoAutomatico",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { clave: { default: "", rendered: false }, texto: { default: "", rendered: false } };
  },
  parseHTML() {
    return [{
      tag: "span[data-dato]",
      getAttrs: (el) => ({ clave: (el as HTMLElement).getAttribute("data-dato"), texto: (el as HTMLElement).textContent }),
    }];
  },
  renderHTML({ node }) {
    return ["span", { "data-dato": node.attrs.clave, class: "rounded-rel-control bg-rel-info-subtle px-1.5 text-rel-dark" }, node.attrs.texto];
  },
  renderText({ node }) {
    return node.attrs.texto;
  },
});

const EXTENSIONES = [
  StarterKit.configure({ heading: { levels: [3] }, link: false, code: false, codeBlock: false, blockquote: false }),
  TableKit.configure({ table: { resizable: false } }),
  NodoDato,
];

const PROSA =
  "text-sm leading-relaxed text-rel-dark [&_.ProseMirror]:outline-hidden [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:font-bold " +
  "[&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 " +
  "[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-rel-border [&_td]:p-2 [&_td]:align-top " +
  "[&_th]:border [&_th]:border-rel-border [&_th]:bg-rel-surface-subtle [&_th]:p-2 [&_th]:text-left";

export function EditorDocumento({
  valor,
  alCambiar,
  etiqueta,
  datos = [],
  soloLectura = false,
}: {
  valor: ContenidoDocumento;
  alCambiar?: (contenido: ContenidoDocumento) => void;
  /** Qué se está escribiendo: «Objetivo». Nombra el campo y la barra. */
  etiqueta: string;
  datos?: DatoAutomatico[];
  soloLectura?: boolean;
}) {
  const editor = useEditor({
    extensions: EXTENSIONES,
    content: valor,
    editable: !soloLectura,
    editorProps: {
      // Tiptap pone `role="textbox"` por defecto: lo que no se edita no lo es.
      attributes: soloLectura
        ? { role: "document", "aria-label": etiqueta }
        : { role: "textbox", "aria-multiline": "true", "aria-label": etiqueta, class: "min-h-32 p-3" },
    },
    onUpdate: ({ editor: e }) => alCambiar?.(e.getJSON()),
  });

  useEffect(() => {
    // Sin el `false`, cambiar de modo avisaría un cambio que nadie hizo.
    editor?.setEditable(!soloLectura, false);
  }, [editor, soloLectura]);

  const activo = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      negrita: e?.isActive("bold") ?? false,
      cursiva: e?.isActive("italic") ?? false,
      subrayado: e?.isActive("underline") ?? false,
      titulo: e?.isActive("heading") ?? false,
      vinetas: e?.isActive("bulletList") ?? false,
      numeros: e?.isActive("orderedList") ?? false,
      tabla: e?.isActive("table") ?? false,
    }),
  });

  if (!editor) return null;
  if (soloLectura) return <EditorContent editor={editor} className={cn(PROSA, "overflow-x-auto")} />;

  const accion = (nombre: string, Icono: LucideIcon, ejecutar: () => void, pulsado?: boolean) => (
    <Button
      type="button"
      variant={pulsado ? "relOutline" : "relGhost"}
      aria-label={nombre}
      title={nombre}
      aria-pressed={pulsado}
      className="min-h-11 min-w-11 px-2"
      // El clic no debe quitarle el foco al texto: lo que se teclee enseguida
      // (un Enter) activaría el botón en vez de escribirse.
      onMouseDown={(e) => e.preventDefault()}
      onClick={ejecutar}
    >
      <Icono aria-hidden="true" />
    </Button>
  );
  const cadena = () => editor.chain().focus();

  return (
    <div className="rounded-rel-card border border-rel-border-strong bg-rel-surface">
      <div role="toolbar" aria-label={`Formato de ${etiqueta}`} className="flex flex-wrap items-center gap-1 rounded-t-rel-card border-b border-rel-border bg-rel-surface-subtle p-1">
        {accion("Negrita", Bold, () => cadena().toggleBold().run(), activo?.negrita)}
        {accion("Cursiva", Italic, () => cadena().toggleItalic().run(), activo?.cursiva)}
        {accion("Subrayado", Underline, () => cadena().toggleUnderline().run(), activo?.subrayado)}
        {accion("Subtítulo", Heading, () => cadena().toggleHeading({ level: 3 }).run(), activo?.titulo)}
        {accion("Lista con viñetas", List, () => cadena().toggleBulletList().run(), activo?.vinetas)}
        {accion("Lista numerada", ListOrdered, () => cadena().toggleOrderedList().run(), activo?.numeros)}
        {accion("Insertar tabla", Table2, () => cadena().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
        {activo?.tabla ? (
          <>
            {accion("Añadir fila", Rows3, () => cadena().addRowAfter().run())}
            {accion("Añadir columna", Columns3, () => cadena().addColumnAfter().run())}
            {accion("Eliminar tabla", Trash2, () => cadena().deleteTable().run())}
          </>
        ) : null}
        {accion("Deshacer", Undo2, () => cadena().undo().run())}
        {accion("Rehacer", Redo2, () => cadena().redo().run())}
        {datos.length ? (
          <Desplegable
            aria-label="Insertar dato automático"
            className="ml-auto w-full sm:w-56"
            value=""
            onChange={(e) => {
              const dato = datos.find((d) => d.clave === e.target.value);
              if (dato) cadena().insertContent({ type: "datoAutomatico", attrs: { clave: dato.clave, texto: dato.valor } }).run();
            }}
          >
            <option value="">Insertar dato automático</option>
            {datos.map((d) => (
              <option key={d.clave} value={d.clave}>{d.etiqueta}</option>
            ))}
          </Desplegable>
        ) : null}
      </div>
      <EditorContent editor={editor} className={cn(PROSA, "overflow-x-auto")} />
    </div>
  );
}
