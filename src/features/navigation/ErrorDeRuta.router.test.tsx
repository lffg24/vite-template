import { fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ErrorDeRuta } from "./ErrorDeRuta";

describe("recuperación con el enrutador real", () => {
  it.each(["loader", "lazy"] as const)("captura un fallo de %s en una ruta hija sin recargarla", async (origen) => {
    const recargar = vi.fn();
    const fallo = new TypeError("Failed to fetch dynamically imported module: https://privado.test/modulo.js");
    const rechazar = async () => { throw fallo; };
    const router = createMemoryRouter([{
      errorElement: <ErrorDeRuta recargar={recargar} />,
      children: [{ path: "/modulo", ...(origen === "lazy" ? { lazy: rechazar } : { loader: rechazar, element: <p>Pantalla</p> }) }],
    }], { initialEntries: ["/modulo"] });
    try {
      render(<RouterProvider router={router} />);
      expect(await screen.findByText("No pudimos abrir esta pantalla")).toBeInTheDocument();
      expect(screen.queryByText(/privado.test|Unexpected Application Error/)).not.toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/modulo");
      expect(recargar).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(recargar).toHaveBeenCalledOnce();
    } finally {
      router.dispose();
    }
  });
});
