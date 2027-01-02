import { describe, expect, it } from "vitest";
import { Decimal as LibDecimal, d as libD } from "../../../src/lib/decimal";
import { Decimal, d, ONE, ZERO } from "../../../src/engine/next/decimal";

describe("next decimal wrapper contract", () => {
  it("re-exports the sole wrapper contract", () => {
    expect(d("1.5").toString()).toBe("1.5");
    expect(ZERO.toString()).toBe("0");
    expect(ONE.toString()).toBe("1");
    expect(d(2) instanceof LibDecimal).toBe(true);
    expect(new Decimal("3").add(d(1)).toString()).toBe("4");
    expect(libD("2").mul(d(3)).toString()).toBe("6");
  });
});
