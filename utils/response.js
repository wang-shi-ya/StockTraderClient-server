function success(data, message = 'success') {
  return { code: 0, message, data };
}

function fail(message = 'error', code = -1) {
  return { code, message, data: null };
}

module.exports = { success, fail };
