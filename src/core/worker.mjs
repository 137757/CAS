import { calculate } from './engine.mjs';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ id: data.id, ...calculate(data) });
  } catch (error) {
    self.postMessage({ id: data.id, error: error.message });
  }
};
