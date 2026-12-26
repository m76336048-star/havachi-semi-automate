import { serve } from './serve.mjs';

// Own the listener in the runner, so teardown doesn't depend on killing a child process.
export default async function setup(config) {
  const url = new URL(config.projects[0].use.baseURL);
  return serve(Number(url.port));
}
