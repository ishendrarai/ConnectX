/**
 * Type declaration shim for express-mongo-sanitize.
 * The package ships its own types in newer versions but the @types package
 * does not exist on npm. This shim covers the API surface we use.
 */

declare module 'express-mongo-sanitize' {
  import { RequestHandler } from 'express'

  interface SanitizeOptions {
    /** Character to replace prohibited keys with. Default: undefined (strips the key). */
    replaceWith?: string
    /** If true, removes keys starting with $ or containing . */
    allowDots?: boolean
    onSanitize?: (params: { req: unknown; key: string }) => void
  }

  function mongoSanitize(options?: SanitizeOptions): RequestHandler
  export = mongoSanitize
}
