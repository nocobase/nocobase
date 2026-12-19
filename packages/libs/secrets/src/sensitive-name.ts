/**
 * Names whose values are credentials, matched against query parameter and object field names. `code` and `state` match
 * only as whole names or in their credential forms, so business fields such as `statusCode`, `countryCode` or
 * `statement` keep their values while an OAuth callback's `?code=…&state=…` stays hidden.
 */
export const sensitiveParameterName: RegExp =
  /password|passwd|passphrase|token|secret|authorization|cookie|api[-_ ]?key|private[-_ ]?key|credential|signature|session|ticket|otp|nonce|^key$|^code$|^state$|auth[-_ ]?code|verify[-_ ]?code|verification[-_ ]?code|sms[-_ ]?code|mfa[-_ ]?code|oauth[-_ ]?state|^pin$|[-_ ]pin$|^cvv$|^cvc$|^ssn$|^jwt$/iu;
