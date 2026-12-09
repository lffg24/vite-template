import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListaEvidencias } from "./ListaEvidencias";

describe("ListaEvidencias", () => {
  it("cuenta lo que está al día y ofrece adjuntar solo lo que falta o venció", () => {
    const alAdjuntar = vi.fn();
    const alVer = vi.fn();
    render(
      <ListaEvidencias
        evidencias={[
          { id: "1", nombre: "Política firmada", estado: "vigente" },
          { id: "2", nombre: "Acta de divulgación", estado: "falta" },
        ]}
        alAdjuntar={alAdjuntar}
        alVer={alVer}
      />,
    );
    expect(screen.getByText("1 de 2 soportes al día")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adjuntar: Acta de divulgación" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver: Política firmada" }));
    expect(alAdjuntar).toHaveBeenCalledWith("2");
    expect(alVer).toHaveBeenCalledWith("1");
  });
});
