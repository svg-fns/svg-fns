export interface IOConfig {
  /** Optional custom DOMParser implementation */
  domParser?: typeof DOMParser;
  /** Optional custom XMLSerializer implementation */
  xmlSerializer?: typeof XMLSerializer;
  /** Browser only: use permissive <svg> lookup (default: false) */
  unsafe?: boolean;
  /** Remove <script> and dangerous embedded elements (default: true) */
  removeScripts?: boolean;
  /** Strip `on*` event handler attributes (default: true) */
  removeEventHandlers?: boolean;
  /** Remove <foreignObject> elements (default: false) */
  removeForeignObject?: boolean;
  /** Enforce root <svg> validation (default: true) */
  strict?: boolean;
}
