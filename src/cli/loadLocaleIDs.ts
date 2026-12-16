import * as prismic from "@prismicio/client";

type LoadLocalesConfig =
	| {
			localeIDs?: string[];
	  }
	| {
			localeIDs?: string[];
			repositoryName: string;
			host?: string;
			accessToken: string;
			fetchFromRepository?: boolean;
	  };

export const loadLocaleIDs = async (config: LoadLocalesConfig): Promise<string[]> => {
	const localeIDs = new Set<string>(config.localeIDs || []);

	if ("repositoryName" in config && config.fetchFromRepository) {
		const client = prismic.createClient(config.repositoryName, {
			host: config.host,
			accessToken: config.accessToken,
			fetch,
		});

		const repository = await client.getRepository();

		for (const language of repository.languages) {
			localeIDs.add(language.id);
		}
	}

	return [...localeIDs];
};
