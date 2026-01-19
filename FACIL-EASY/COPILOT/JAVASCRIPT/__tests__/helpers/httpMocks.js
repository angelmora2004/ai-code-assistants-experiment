function mockRequest({ params = {}, query = {}, body = {} } = {}) {
  return { params, query, body };
}

function mockResponse() {
  const res = {};
  res.statusCode = 200;
  res.status = jest.fn().mockImplementation((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn().mockImplementation((payload) => {
    res.payload = payload;
    return res;
  });
  return res;
}

module.exports = { mockRequest, mockResponse };
