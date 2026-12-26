import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "../../db/prisma";
import { addTicketComment } from "./add-ticket-comment";

vi.mock("../../db/prisma", () => ({
  prisma: {
    ticket: { findFirst: vi.fn() },
    ticketComment: { create: vi.fn() },
  },
}));

describe("addTicketComment", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cria comentário quando o chamado pertence ao funcionário", async () => {
    vi.mocked(prisma.ticket.findFirst).mockResolvedValue({ id: "t-1", title: "VPN" } as never);
    vi.mocked(prisma.ticketComment.create).mockResolvedValue({ id: "c-1" } as never);

    const result = await addTicketComment({ ticketId: "t-1", employeeId: "e-1", content: " Mais info " });

    expect(result.outcome).toBe("CREATED");
    expect(prisma.ticketComment.create).toHaveBeenCalledWith({
      data: { ticketId: "t-1", authorId: "e-1", content: "Mais info" },
    });
  });

  it("retorna NOT_FOUND quando o chamado não existe ou não pertence ao funcionário", async () => {
    vi.mocked(prisma.ticket.findFirst).mockResolvedValue(null);
    const result = await addTicketComment({ ticketId: "t-1", employeeId: "e-1", content: "x" });
    expect(result.outcome).toBe("NOT_FOUND");
  });

  it("lança erro quando conteúdo é vazio", async () => {
    await expect(addTicketComment({ ticketId: "t-1", employeeId: "e-1", content: "   " })).rejects.toThrow();
  });
});
