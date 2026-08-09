import { expect, test, type Page } from "@playwright/test";

import { login, logoutFromProfile } from "./helpers/auth";
import { loadSeedData } from "./helpers/test-data";

async function openPropertyByTitle(page: Page, title: string) {
  await page
    .getByPlaceholder("Buscar propiedades, ubicaciones, agentes...")
    .fill(title);
  await page.getByRole("button", { name: title }).click();
  await expect(page).toHaveURL(/\/propiedad\//);
}

async function sendThreadMessage(page: Page, body: string) {
  const composer = page.getByPlaceholder("Escribí tu mensaje...");
  await expect(composer).toBeEnabled();
  await composer.fill(body);
  await composer.press("Enter");
  await expect(page.getByText(body).first()).toBeVisible();
}

/** Thread page has no footer; logout needs a shell page with Perfil. */
async function logoutFromShell(page: Page) {
  await page.goto("/explorar");
  await expect(page.getByTestId("app-footer")).toBeVisible();
  await logoutFromProfile(page);
}

test.describe("Client ↔ Agent with Owner read-only", () => {
  test("client and agent chat; owner observes read-only; other agent blocked", async ({
    page,
    request,
  }) => {
    const seed = loadSeedData();
    const clientMessage = "Mensaje de prueba del cliente";
    const agentMessage = "Respuesta de prueba del agente";

    // --- Client starts conversation with agent publisher ---
    await login(page, seed.client.email, seed.password);
    await openPropertyByTitle(page, seed.agentPublishedProperty.title);

    await expect(page.getByRole("button", { name: "Contactar" })).toBeEnabled();
    await page.getByRole("button", { name: "Contactar" }).click();
    await expect(page).toHaveURL(/\/mensajes\/[0-9a-f-]+/);

    const conversationUrl = page.url();
    const conversationId = conversationUrl.split("/mensajes/")[1]?.split("?")[0];
    expect(conversationId).toBeTruthy();

    await sendThreadMessage(page, clientMessage);
    await logoutFromShell(page);

    // --- Agent can reply ---
    await login(page, seed.agent.email, seed.password);
    await page.goto(`/mensajes/${conversationId}`);
    await expect(page.getByText(clientMessage).first()).toBeVisible();
    await expect(page.getByText("Solo lectura")).toHaveCount(0);
    await sendThreadMessage(page, agentMessage);
    await logoutFromShell(page);

    // --- Owner observes read-only, can still schedule visit ---
    await login(page, seed.owner.email, seed.password);
    await page.goto(`/mensajes/${conversationId}`);
    await expect(page.getByText(clientMessage).first()).toBeVisible();
    await expect(page.getByText(agentMessage).first()).toBeVisible();
    await expect(page.getByText("Solo lectura").first()).toBeVisible();
    await expect(
      page.getByPlaceholder("Conversación de solo lectura"),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Agendar visita" }).first(),
    ).toBeVisible();

    async function loginAccessToken(email: string) {
      const response = await request.post("http://127.0.0.1:3000/auth/login", {
        data: { email, password: seed.password },
      });
      expect(response.ok()).toBeTruthy();
      const body = await response.json();
      const token =
        body?.data?.accessToken
        ?? body?.data?.token
        ?? body?.accessToken
        ?? body?.token;
      expect(token).toBeTruthy();
      return token as string;
    }

    // Backend enforcement (owner observer)
    const ownerToken = await loginAccessToken(seed.owner.email);

    const getConversation = await request.get(
      `http://127.0.0.1:3000/property-conversations/${conversationId}`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    expect(getConversation.status()).toBe(200);
    expect((await getConversation.json()).data.readOnly).toBe(true);

    const getMessages = await request.get(
      `http://127.0.0.1:3000/property-conversations/${conversationId}/messages`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    expect(getMessages.status()).toBe(200);

    const postMessage = await request.post(
      `http://127.0.0.1:3000/property-conversations/${conversationId}/messages`,
      {
        headers: { authorization: `Bearer ${ownerToken}` },
        data: { body: "Owner must not send" },
      },
    );
    expect(postMessage.status()).toBe(403);

    const postRead = await request.post(
      `http://127.0.0.1:3000/property-conversations/${conversationId}/read`,
      { headers: { authorization: `Bearer ${ownerToken}` } },
    );
    expect(postRead.status()).toBe(403);

    // Other assigned agent cannot access
    const otherToken = await loginAccessToken(seed.otherAgent.email);

    const otherGet = await request.get(
      `http://127.0.0.1:3000/property-conversations/${conversationId}`,
      { headers: { authorization: `Bearer ${otherToken}` } },
    );
    expect(otherGet.status()).toBe(403);

    const otherPost = await request.post(
      `http://127.0.0.1:3000/property-conversations/${conversationId}/messages`,
      {
        headers: { authorization: `Bearer ${otherToken}` },
        data: { body: "Other agent must not send" },
      },
    );
    expect(otherPost.status()).toBe(403);
  });
});
