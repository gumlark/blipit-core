import "styled-components";
import type { AppTheme } from "./theme.js";
declare module "styled-components" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- supplies the game token contract to styled-components
  interface DefaultTheme extends AppTheme {}
}
