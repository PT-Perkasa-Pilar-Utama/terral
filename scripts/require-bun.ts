// Bun < 1.5 has no built-in `lint` / `fmt`, so those package.json scripts would call themselves.
if (!Bun.semver.satisfies(Bun.version, ">=1.5.0")) {
  console.error(`Bun ${Bun.version} is too old. Run: bun upgrade`);
  process.exit(1);
}
