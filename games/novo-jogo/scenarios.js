// Add future environments here; both entrance menus use this same catalog.
export const SCENARIOS = Object.freeze([
  { id: "1", name: "Cenário 1", description: "Campo de grama alta", grass: { nearCount: 3800, farCount: 900, minHeight: 1.05, heightRange: 1.13, bendScale: 1, widthScale: 1, canopyHeight: 1.2 } },
  { id: "2", name: "Cenário 2", description: "Campo de grama curta e densa", grass: { nearCount: 16000, farCount: 1200, minHeight: 0.12, heightRange: 0.16, bendScale: 0.14, widthScale: 1.4, canopyHeight: 0.035 } },
  { id: "3", name: "Cenário 3", description: "Trem industrial · campo de grama curta", structure:"train", grass: { nearCount: 16000, farCount: 1200, minHeight: 0.12, heightRange: 0.16, bendScale: 0.14, widthScale: 1.4, canopyHeight: 0.035 } },
]);

export function getScenario(id) {
  return SCENARIOS.find(scenario => scenario.id === id) ?? null;
}

export function populateScenarioLinks(container, base = "") {
  for (const scenario of SCENARIOS) {
    const link = document.createElement("a");
    link.href = `${base}?cenario=${scenario.id}`;
    const name = document.createElement("strong");
    name.textContent = scenario.name;
    const description = document.createElement("span");
    description.textContent = scenario.description;
    link.append(name, description);
    container.append(link);
  }
}
