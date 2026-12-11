# Shared libraries

Create Nx library projects in this directory when code is intentionally shared between `apps/web` and `apps/mobile`. Keep app-specific features in their application until a real shared use case exists.

Generate a library with Nx, for example:

```sh
npx nx g @nx/js:lib shared-types --directory=libs/shared-types
```
