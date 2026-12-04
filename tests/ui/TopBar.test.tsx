import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TopBar } from "@/components/ui";

describe("TopBar", () => {
  it("shows the back button, the title and extra buttons", () => {
    render(
      <TopBar title="Küberturvalisus">
        <button type="button">Logi välja</button>
      </TopBar>,
    );
    expect(screen.getByRole("link", { name: "Tagasi külasse" })).toBeInTheDocument();
    expect(screen.getByText("Küberturvalisus")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logi välja" })).toBeInTheDocument();
  });

  it("with `center` shows that text in the middle instead of the title", () => {
    render(
      <TopBar title="Avaekraan" center={<span>Avaekraan › Õppetund 3 · Teavitused</span>}>
        <button type="button">Õppetunnid</button>
      </TopBar>,
    );
    expect(screen.getByText("Avaekraan › Õppetund 3 · Teavitused")).toBeInTheDocument();
    expect(screen.queryByText("Avaekraan")).toBeNull(); // the title is replaced, not doubled
    expect(screen.getByRole("button", { name: "Õppetunnid" })).toBeInTheDocument();
  });
});
