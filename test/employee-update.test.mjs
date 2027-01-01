import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import { createServer as createVite } from 'vite';

test('editing an employee submits all fields to the Spring PUT endpoint', async (t) => {
  const employee = {firstName: 'Test', lastName: 'Name', email: 'test@example.invalid', departmentId: '3'};
  const api = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    response.end(JSON.stringify({method: request.method, path: request.url, body}));
  });
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  t.after(() => api.close());

  const vite = await createVite({
    configFile: false, envFile: false,
    define: {'import.meta.env.VITE_APIURL': JSON.stringify(`http://127.0.0.1:${api.address().port}/api`)},
    server: {middlewareMode: true, hmr: false, watch: null},
    optimizeDeps: {noDiscovery: true},
  });
  t.after(() => vite.close());
  const {updateEmployee} = await vite.ssrLoadModule('/src/services/EmployeeService.js');
  const {data} = await updateEmployee(42, employee);
  assert.equal(data.method, 'PUT');
  assert.equal(data.path, '/api/employees/42');
  assert.deepEqual(JSON.parse(data.body), employee);
});
