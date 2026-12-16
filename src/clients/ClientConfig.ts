import { version } from "../../package.json";
import { Config } from "../lib/Config.ts";

export class ClientConfig {
  static readonly #API_KEY = Config.load().apiKey;

  // Keyless requests also go to api.jup.ag (lite-api.jup.ag is being phased out)
  public static readonly host = "https://api.jup.ag";

  public static readonly headers: Record<string, string> = {
    "User-Agent": `jupiter-cli/${version}`,
    "x-client-platform": "devtools.cli",
    ...(this.#API_KEY && {
      "x-api-key": this.#API_KEY,
    }),
  };
}
