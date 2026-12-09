import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CargaModulo } from "./CargaModulo";

it("anuncia la carga con ilustración decorativa y sin inventar avance", () => {
  const { container } = render(<CargaModulo />);
  expect(screen.getByRole("status")).toHaveTextContent("Preparando tu espacio");
  expect(container.querySelector("img")).toHaveAttribute("alt", "");
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.queryByText(/\d+\s*%/)).toBeNull();
});
