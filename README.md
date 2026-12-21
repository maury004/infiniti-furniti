# Infiniti Furniti — Configurador Paramétrico de Muebles y Despiece

Paquete base de documentación, esquema y motor de optimización de cortes (guillotina 2D + reutilización de retazos) listo para desarrollar con **Antigravity** y subir a `https://github.com/maury004/infiniti-furniti.git`.

## Estructura
- `AGENTS.md`
- `docs/01-prd.md`
- `docs/02-domain-rules.md`
- `docs/03-architecture.md`
- `docs/04-lookdev-spec.md`
- `docs/05-acceptance-criteria.md`
- `src/core/schema.ts`
- `src/core/nesting.ts`
- `src/core/bom.ts`
- `src/scene/.gitkeep`
- `src/ui/.gitkeep`

## Publicación rápida en GitHub
```bash
unzip infiniti-furniti-pack.zip -d .
cd infiniti-furniti
git init
git add .
git commit -m "chore: add specs, schema, bom and guillotine nesting engine"
git branch -M main
git remote add origin https://github.com/maury004/infiniti-furniti.git
git push -u origin main
```
