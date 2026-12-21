import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load() {
  const source = readFileSync(new URL("../src/lib/navigation.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  // ikon lucide cukup diganti nama string
  const icons = new Proxy({}, { get: (_, name) => String(name) });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require: (name) => {
      if (name === "lucide-react") return icons;
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

const nav = load();

test("home page per role after login", () => {
  assert.equal(nav.homePathFor(["admin"]), "/dashboard");
  assert.equal(nav.homePathFor(["office"]), "/dashboard");
  assert.equal(nav.homePathFor(["service"]), "/invoices");
  assert.equal(nav.homePathFor(["sales"]), "/sales");
  assert.equal(nav.homePathFor([]), null);
});

test("service only reaches invoices, sales only reaches sales", () => {
  assert.equal(nav.canAccessPath("/invoices", ["service"]), true);
  assert.equal(nav.canAccessPath("/sales", ["service"]), false);
  assert.equal(nav.canAccessPath("/dashboard", ["service"]), false);
  assert.equal(nav.canAccessPath("/", ["service"]), false);
  assert.equal(nav.canAccessPath("/employes/12", ["service"]), false);
  assert.equal(nav.canAccessPath("/users", ["service"]), false);

  assert.equal(nav.canAccessPath("/sales", ["sales"]), true);
  assert.equal(nav.canAccessPath("/invoices", ["sales"]), false);
  assert.equal(nav.canAccessPath("/items/3", ["sales"]), false);
});

test("office reads everything except user management; admin everything", () => {
  for (const p of ["/", "/dashboard", "/items/1", "/supplier", "/mcu", "/trainings/5", "/invoices", "/Activity-log"]) {
    assert.equal(nav.canAccessPath(p, ["office"]), true, p);
    assert.equal(nav.canAccessPath(p, ["admin"]), true, p);
  }
  assert.equal(nav.canAccessPath("/users", ["office"]), false);
  assert.equal(nav.canAccessPath("/sales", ["office"]), false);
  assert.equal(nav.canAccessPath("/sales", ["admin"]), true);
  assert.equal(nav.canAccessPath("/users", ["admin"]), true);
  // route tak terdaftar: default tolak kecuali admin
  assert.equal(nav.canAccessPath("/unknown", ["office"]), false);
});

test("write access: invoice for admin & service, office read-only", () => {
  assert.equal(nav.canWritePath("/invoices", ["service"]), true);
  assert.equal(nav.canWritePath("/invoices", ["admin"]), true);
  assert.equal(nav.canWritePath("/invoices", ["office"]), false);
  assert.equal(nav.canWritePath("/supplier", ["office"]), false);
  assert.equal(nav.canWritePath("/supplier", ["admin"]), true);
});

test("visible menu per role, with Master Data and Service groups", () => {
  // Array.from: array dari vm punya prototype lain, deepEqual butuh realm yang sama
  const labels = (roles) =>
    Array.from(
      nav.visibleNav(roles).flatMap((s) =>
        s.entries.map((e) => (e.kind === "group" ? `${e.label}[${e.items.map((i) => i.label).join(",")}]` : e.label)),
      ),
    );

  assert.deepEqual(labels(["service"]), ["Service[Invoice]"]);
  assert.deepEqual(labels(["sales"]), ["Sales"]);

  const admin = labels(["admin"]);
  // urutan main menu: Dashboard, Service, Sales, Master Data (paling bawah)
  assert.deepEqual(admin.slice(0, 4), [
    "Dashboard",
    "Service[Invoice,Employees Contract]",
    "Sales",
    "Master Data[Master Items,Suppliers,MCU,Training,Employees,Groups]",
  ]);
  assert.ok(admin.includes("User Management"));
  const office = labels(["office"]);
  assert.ok(!office.includes("User Management"));
  assert.ok(!office.includes("Sales"));
  assert.ok(office.includes("Service[Invoice,Employees Contract]"));
});

test("unknown role strings are ignored", () => {
  assert.deepEqual(Array.from(nav.toRoles(["Admin", "super_admin", "sales"])), ["admin", "sales"]);
});
