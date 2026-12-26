import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TarjetaIndicador } from "./TarjetaIndicador";

describe("TarjetaIndicador", () => {
  it("dice el estado con texto y abre el detalle", () => {
    const alAbrir = vi.fn();
    render(
      <TarjetaIndicador nombre="Frecuencia" estado={{ texto: "Fuera de meta", tono: "peligro" }} valor="2" serie={[1, 2]} meta={1} etiquetaSerie="Serie" alAbrir={alAbrir} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Frecuencia.*Fuera de meta/ }));
    expect(alAbrir).toHaveBeenCalledOnce();
  });
});
