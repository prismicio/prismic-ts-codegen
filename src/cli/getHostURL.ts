/** Returns the URL of a Prismic service on a host, such as `https://customtypes.eu.prismic.io`. */
export const getHostURL = (subdomain: string, host: string): string => {
	const protocol = /(^|\.)(test|localhost)(:\d+)?$/.test(host) ? "http" : "https";

	return `${protocol}://${subdomain}.${host}`;
};
