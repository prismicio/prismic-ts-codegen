import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, it, vi } from "vitest";

const runCLI = async (config: Record<string, unknown>) => {
	const dir = mkdtempSync(join(tmpdir(), "prismic-ts-codegen-"));
	const configPath = join(dir, "prismicCodegen.config.ts");
	const output = join(dir, "types.generated.ts");
	writeFileSync(configPath, `export default ${JSON.stringify({ ...config, output })};`);

	const fetch = vi.fn(async (url: string | URL) => {
		const { pathname } = new URL(url);

		return Response.json(
			pathname === "/api/v2"
				? {
						refs: [{ id: "master", ref: "ref", label: "Master", isMasterRef: true }],
						languages: [{ id: "en-us", name: "English" }],
					}
				: [],
		);
	});
	vi.stubGlobal("fetch", fetch);
	vi.spyOn(console, "info").mockImplementation(() => {});
	vi.spyOn(process, "argv", "get").mockReturnValue([
		"node",
		"prismic-ts-codegen",
		"-c",
		configPath,
	]);

	const exit = vi.spyOn(process, "exit").mockImplementation(() => undefined as never);
	const error = vi.spyOn(console, "error").mockImplementation(() => {});

	vi.resetModules();
	await import("../src/cli");
	await vi.waitFor(() => expect(existsSync(output) || exit.mock.calls.length > 0).toBe(true));

	return {
		urls: fetch.mock.calls.map(([url]) => String(url)).sort(),
		error: error.mock.calls.flat().join("\n"),
	};
};

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

it.each([
	[undefined, "https://customtypes.prismic.io", "https://my-repo.cdn.prismic.io"],
	["eu.prismic.io", "https://customtypes.eu.prismic.io", "https://my-repo.cdn.eu.prismic.io"],
	["wroom.io", "https://customtypes.wroom.io", "https://my-repo.cdn.wroom.io"],
	["wroom.test", "http://customtypes.wroom.test", "http://my-repo.cdn.wroom.test"],
	["localhost:8080", "http://customtypes.localhost:8080", "http://my-repo.cdn.localhost:8080"],
])("fetches models and locales from host %s", async (host, customTypesAPI, documentAPI) => {
	const { urls } = await runCLI({
		repositoryName: "my-repo",
		host,
		customTypesAPIToken: "token",
		models: { fetchFromRepository: true },
		locales: { fetchFromRepository: true },
	});

	expect(urls).toStrictEqual([
		`${customTypesAPI}/customtypes`,
		`${customTypesAPI}/slices`,
		`${documentAPI}/api/v2`,
	]);
});

it.each(["https://eu.prismic.io", "eu.prismic.io/", ""])(
	"rejects invalid host %j",
	async (host) => {
		const { urls, error } = await runCLI({
			repositoryName: "my-repo",
			host,
			customTypesAPIToken: "token",
			models: { fetchFromRepository: true },
		});

		expect(urls).toStrictEqual([]);
		expect(error).toMatch("Use a host without a protocol or path");
	},
);
