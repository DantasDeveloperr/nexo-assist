import { PrismaClient } from "../src/generated/prisma/client.ts";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

const passwordHash = await bcrypt.hash("123456", 10);

// Analista de teste
const analyst = await prisma.employee.upsert({
  where: { email: "analista@nexo.com.br" },
  update: { role: "ANALYST" },
  create: {
    name: "Rafael Lima",
    email: "analista@nexo.com.br",
    passwordHash,
    role: "ANALYST",
  },
});

// Funcionário de teste (para simular a ponta do funcionário)
const employee = await prisma.employee.upsert({
  where: { email: "funcionario@nexo.com.br" },
  update: {},
  create: {
    name: "Ana Souza",
    email: "funcionario@nexo.com.br",
    passwordHash,
    role: "EMPLOYEE",
  },
});

console.log("Analista criado/atualizado:", analyst.email, "| role:", analyst.role);
console.log("Funcionário criado/atualizado:", employee.email, "| role:", employee.role);
console.log("Senha dos dois: 123456");

await prisma.$disconnect();