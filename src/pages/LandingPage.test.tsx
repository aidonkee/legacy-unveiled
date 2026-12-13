import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import LandingPage from "./LandingPage";
import { AuthContext, type AuthContextType } from "@/context/auth";

const signedOut: AuthContextType = {
  user: null,
  session: null,
  loading: false,
  loginWithGitHub: async () => undefined,
  logout: async () => undefined,
};

describe("LandingPage", () => {
  it("показывает три тарифа и не показывает выдуманную статистику", () => {
    render(
      <AuthContext.Provider value={signedOut}>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getAllByRole("button", { name: "LOAD_NODE" })).toHaveLength(3);
    for (const tier of ["STARTUP", "PROFESSIONAL", "ENTERPRISE"]) {
      expect(screen.getByText(tier)).toBeInTheDocument();
    }
    expect(screen.queryByText(/NEURAL-LINK/)).not.toBeInTheDocument();
    expect(screen.queryByText(/COBOL/)).not.toBeInTheDocument();
  });
});
