// Creates and migrates the test database before the API starts. Uses the same setup as the
// database tests, which refuses any database whose name does not end in `_test`.
import setup from '../src/test/global-setup.js';

await setup();
