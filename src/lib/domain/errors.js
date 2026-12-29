/** An error whose message is written for the person using the site. */
export class ExpectedError extends Error {
  expected = true;
}

export const say = (message) => new ExpectedError(message);

export const fail = (message) => {
  throw say(message);
};

export const isExpected = (error) =>
  error instanceof Error && "expected" in error && error.expected === true;

export const messageOf = (error) => (error instanceof Error ? error.message : String(error));
