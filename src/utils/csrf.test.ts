import sinon from "sinon";
import { t, Test } from "tap";

// test objects

const generateCsrfTokenFake = sinon.fake.returns("CSRF_TOKEN");
const doubleCsrfProtection = () => {};
const doubleCsrfFake = sinon.fake.returns({
  generateCsrfToken: generateCsrfTokenFake,
  doubleCsrfProtection,
});
const csrfSecret = "Bananas?";

// helpers

function importModule(t: Test) {
  return t.mockRequire("./csrf", {
    "csrf-csrf": {
      doubleCsrf: doubleCsrfFake,
    },
    "./config": {
      csrfSecret,
    },
  });
}

t.test("utils/csrf", async (t) => {
  t.beforeEach(async () => {
    sinon.resetBehavior();
    sinon.resetHistory();
  });

  t.test("creates CSRF utilities with expected options", async (t) => {
    importModule(t);

    t.ok(doubleCsrfFake.called);
    const {
      getSecret,
      getSessionIdentifier,
      getCsrfTokenFromRequest,
      cookieOptions,
    } = doubleCsrfFake.firstCall.firstArg;
    t.equal(getSecret(), csrfSecret, "expected csrf secret");
    t.equal(
      getSessionIdentifier({ session: { csrfSessionId: "session-id" } }),
      "session-id",
    );
    t.equal(getSessionIdentifier({}), "");
    const token = getCsrfTokenFromRequest({
      body: { csrf_token: "CSRF_TOKEN" },
    });
    t.equal(token, "CSRF_TOKEN", "expected token fetching function");
    t.equal(getCsrfTokenFromRequest({}), undefined);
    t.same(cookieOptions, { maxAge: 86400000 }, "expected cookie options");
  });

  t.test("generateCsrfToken", async (t) => {
    const { generateCsrfToken } = importModule(t);

    t.test(
      "binds each token to a stable identifier for the session",
      async (t) => {
        const req: { session?: { csrfSessionId?: string } } = {};
        const res = {};
        t.equal(generateCsrfToken(req, res, true), "CSRF_TOKEN");
        const sessionId = req.session?.csrfSessionId;
        t.ok(sessionId);
        t.same(generateCsrfTokenFake.lastCall.args, [
          req,
          res,
          { overwrite: true },
        ]);
        generateCsrfToken(req, res);
        t.equal(req.session?.csrfSessionId, sessionId);
      },
    );
  });

  t.test("validateCsrfToken", async (t) => {
    const { validateCsrfToken } = importModule(t);

    t.test(
      "is a function that returns the doubleCsrfProtection middleware",
      async (t) => {
        const result = validateCsrfToken();
        t.equal(result, doubleCsrfProtection);
      },
    );
  });
});
