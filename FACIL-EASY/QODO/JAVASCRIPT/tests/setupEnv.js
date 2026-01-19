// Set env for tests without touching real DB
process.env.PGHOST = 'test-host';
process.env.PGPORT = '5432';
process.env.PGDATABASE = 'test-db';
process.env.PGUSER = 'test-user';
process.env.PGPASSWORD = 'test-pass';
process.env.PORT = '0';

// Mock db module by default in tests; individual tests can override
jest.mock('../server/db', () => {
  const queries = [];
  return {
    __queries: queries,
    query: jest.fn(async (text, params) => {
      queries.push({ text, params });
      // Provide minimal defaults; tests can override implementation per case
      if (/FROM students s\s+LEFT JOIN grades/.test(text) && /GROUP BY s.id/.test(text)) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    }),
  };
});
