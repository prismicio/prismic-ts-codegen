import * as prismic from "@prismicio/client";

import { getHostURL } from "./getHostURL";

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
		const repositoryNameOrEndpoint = config.host
			? `${getHostURL(`${config.repositoryName}.cdn`, config.host)}/api/v2`
			: config.repositoryName;
		const client = prismic.createClient(repositoryNameOrEndpoint, {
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
