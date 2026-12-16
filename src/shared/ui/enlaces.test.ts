import { describe, expect, it } from "vitest";

import { clasificarEnlace } from "./enlaces";

describe("clasificarEnlace", () => {
  it("reconoce una carpeta de Drive aunque la URL sea larga y traiga parámetros", () => {
    const r = clasificarEnlace(
      "https://drive.google.com/drive/u/0/folders/1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE?usp=sharing&resourcekey=0-abc",
    );
    expect(r).toMatchObject({ valido: true, tipo: "carpeta", host: "drive.google.com" });
    expect(r.vistaPrevia).toBe("https://drive.google.com/embeddedfolderview?id=1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE#list");
  });

  it("reconoce archivo, hoja, documento y presentación con su vista previa", () => {
    expect(clasificarEnlace("https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=sharing"))
      .toMatchObject({ tipo: "archivo", vistaPrevia: "https://drive.google.com/file/d/1AbCdEfGhIjKlMn/preview" });
    expect(clasificarEnlace("https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMn/edit#gid=0"))
      .toMatchObject({ tipo: "hoja", vistaPrevia: "https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMn/preview" });
    expect(clasificarEnlace("https://docs.google.com/document/d/1AbCdEfGhIjKlMn/edit"))
      .toMatchObject({ tipo: "documento" });
    expect(clasificarEnlace("https://docs.google.com/presentation/d/1AbCdEfGhIjKlMn/edit"))
      .toMatchObject({ tipo: "presentacion" });
  });

  it("un formulario se reconoce pero no ofrece vista previa", () => {
    expect(clasificarEnlace("https://docs.google.com/forms/d/e/1FAIpQLSabc/viewform"))
      .toMatchObject({ tipo: "formulario", vistaPrevia: null });
  });

  it("cualquier otro sitio es un enlace externo sin vista previa", () => {
    expect(clasificarEnlace("https://www.relconsilium.com/informe.pdf"))
      .toMatchObject({ valido: true, tipo: "enlace", host: "relconsilium.com", vistaPrevia: null });
  });

  it("el host se compara exacto: un sufijo o un subdominio ajeno no se hace pasar por Google", () => {
    for (const url of [
      "https://drive.google.com.evil.com/drive/folders/1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE",
      "https://evil.com/drive.google.com/file/d/1AbCdEfGhIjKlMn/view",
      "https://docs.google.com.evil.com/spreadsheets/d/1AbCdEfGhIjKlMn/edit",
    ]) {
      const r = clasificarEnlace(url);
      expect(r.tipo).toBe("enlace");
      expect(r.vistaPrevia).toBeNull();
    }
  });

  it.each([
    ["http://drive.google.com/file/d/1AbCdEfGhIjKlMn/view"],
    ["javascript:alert(1)"],
    ["data:text/html;base64,AAAA"],
    ["ftp://servidor/archivo"],
    ["drive.google.com/file/d/1AbCdEfGhIjKlMn"],
    ["https://usuario:clave@drive.google.com/file/d/1AbCdEfGhIjKlMn/view"],
    [""],
    [null],
    [undefined],
  ])("%s no es un enlace utilizable", (entrada) => {
    expect(clasificarEnlace(entrada as string | null | undefined).valido).toBe(false);
  });
});
