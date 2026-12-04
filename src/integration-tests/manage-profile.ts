import { parse as parseHtml } from "node-html-parser";
import sinon from "sinon";
import { t } from "tap";

import { LocalFileProvider } from "../data/file-providers/local";
import { testCredential1, testUser1 } from "../utils/testing/data";
import {
  assertHtmlResponse,
  assertRedirectResponse,
  assertUserAndAssociatedCredentials,
  createIntegrationTestState,
  doSignIn,
  doSignOut,
  navigatePage,
  postForm,
} from "../utils/testing/integration";

// NOTE: Tap should be run with --bail to stop on first failed assertion

t.test("Manage profile", async (t) => {
  t.beforeEach(async () => {
    sinon.resetBehavior();
    sinon.resetHistory();
  });

  const fileProvider = new LocalFileProvider();
  await fileProvider.initialize();
  const user1 = testUser1();
  const cred1 = testCredential1();
  const updatedDisplayName = "Bob User 2";

  // start with an already registered user
  const state = await createIntegrationTestState(t, fileProvider, {
    users: [user1],
    // Registration stores a separate copy of the user with the credential.
    credentials: [{ ...cred1, user: { ...user1 } }],
    invites: [],
    shares: [],
  });

  t.test("Initial data state", async (t) => {
    // we should have an existing user and cred
    t.equal(state.users.length, 1);
    t.equal(state.credentials.length, 1);
  });

  t.test("Sign in with existing passkey", async (t) => {
    await doSignIn(t, state, user1.username, cred1);
  });

  t.test("Go to profile page", async (t) => {
    const response = await navigatePage(state, "/profile");
    assertHtmlResponse(t, response);
  });

  t.test("Update user's profile (display name)", async (t) => {
    const response = await postForm(state, "/profile", {
      csrf_token: state.csrfToken,
      action: "update_profile",
      display_name: updatedDisplayName,
    });

    assertRedirectResponse(t, response, "/");

    // Bob's user profile should be updated
    assertUserAndAssociatedCredentials(
      t,
      state,
      user1.username,
      updatedDisplayName,
      [],
    );
  });

  t.test("Keep the updated display name after signing in again", async (t) => {
    await doSignOut(t, state);
    await doSignIn(t, state, user1.username, cred1);

    const response = await navigatePage(state, "/profile");
    assertHtmlResponse(t, response);
    const displayName = parseHtml(response.text)
      .querySelector('input[name="display_name"]')
      ?.getAttribute("value");
    t.equal(displayName, updatedDisplayName);
  });
});
