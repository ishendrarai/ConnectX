/**
 * Type declaration shim for xss-clean.
 * The xss-clean package has no official @types — this provides minimal typings.
 */

declare module 'xss-clean' {
  import { RequestHandler } from 'express'
  function xssClean(): RequestHandler
  export = xssClean
}
