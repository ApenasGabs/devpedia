import { describe, expect, it } from "vitest";
import { hitTest, initialPositions, settle, step } from "./forceLayout";

describe("forceLayout", () => {
  it("posições iniciais são determinísticas", () => {
    const a = initialPositions([{ id: "a", radius: 5 }, { id: "b", radius: 5 }]);
    const b = initialPositions([{ id: "a", radius: 5 }, { id: "b", radius: 5 }]);
    expect(a).toEqual(b);
  });

  it("nós ligados ficam mais próximos que nós soltos", () => {
    const nodes = initialPositions(["a", "b", "c"].map((id) => ({ id, radius: 5 })));
    settle(nodes, [{ source: "a", target: "b" }]);
    const d = (p: string, q: string) => {
      const [m, n] = [nodes.find((x) => x.id === p)!, nodes.find((x) => x.id === q)!];
      return Math.hypot(m.x - n.x, m.y - n.y);
    };
    expect(d("a", "b")).toBeLessThan(d("a", "c"));
    expect(nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))).toBe(true);
  });

  it("energia diminui e nó fixo não se move", () => {
    const nodes = initialPositions(["a", "b"].map((id) => ({ id, radius: 5 })));
    nodes[0].fixed = true;
    const { x, y } = nodes[0];
    const first = step(nodes, []);
    settle(nodes, []);
    expect(step(nodes, [])).toBeLessThan(first);
    expect([nodes[0].x, nodes[0].y]).toEqual([x, y]);
  });

  it("hitTest encontra o nó sob o ponteiro", () => {
    const nodes = [{ id: "a", x: 0, y: 0, vx: 0, vy: 0, radius: 6 }];
    expect(hitTest(nodes, 3, 3)?.id).toBe("a");
    expect(hitTest(nodes, 40, 40)).toBeNull();
  });
});
