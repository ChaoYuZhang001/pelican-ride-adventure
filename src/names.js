// A nickname can be interpolated in labels without allowing HTML punctuation.
// Use the same alphabet in the browser, the ranking service and socket rooms.
export const nameOk = (name) =>
  typeof name === 'string' &&
  /^[A-Za-z0-9_\u3400-\u9fff\u3041-\u3096\u309d-\u309f\u30a1-\u30fa\u30fc-\u30ff\uac00-\ud7a3\u3131-\u318e々〇]{1,10}$/u.test(
    name,
  )
