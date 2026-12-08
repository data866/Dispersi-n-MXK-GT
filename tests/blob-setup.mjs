import {register} from 'node:module';
process.env.BLOB_READ_WRITE_TOKEN='isolated-test-token';
register('./blob-loader.mjs',import.meta.url);
