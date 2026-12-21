import { expectTypeOf, it } from "vitest";
import type { IcerikBelgesi } from "../../editor";
import type { Prisma } from "./generated/client";

it("içerik belgesi JSON alanına dönüşümsüz yazılabilir (spec 0007 review L-2)", () => {
  expectTypeOf<IcerikBelgesi>().toExtend<Prisma.InputJsonValue>();
});
