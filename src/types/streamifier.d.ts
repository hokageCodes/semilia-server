declare module 'streamifier' {
  import { Readable } from 'stream';
  export function createReadStream(data: Buffer | string): Readable;
}
