import { ParamMap } from "@angular/router";

import { Utils } from "@bitwarden/common/platform/misc/utils";

/** A shared folder that a link from one of the business's other systems asks for. */
export type SharedFolderRequest = {
  name: string;
  /** The other system's own reference, which is how a folder that was already made is found again. */
  externalId: string;
  /** The name of the shared folder to put it in, and to copy the access of, if there is one. */
  parent: string | null;
  /** Where to go afterwards. The new folder's ID is added to it as "folder". */
  returnTo: URL;
};

/** Reads the link, or returns null if any of it is missing or not allowed. */
export function readSharedFolderRequest(
  params: ParamMap,
  vaultAddress: string,
): SharedFolderRequest | null {
  // A slash would put the folder inside another one.
  const name = params
    .get("name")
    ?.replace(/\s*\/\s*/g, "-")
    .trim();
  const externalId = params.get("externalId");
  const returnTo = readReturnAddress(params.get("returnTo"), vaultAddress);
  if (
    !name ||
    name.length > 200 ||
    !externalId ||
    !/^[\w-]{1,100}$/.test(externalId) ||
    !returnTo
  ) {
    return null;
  }

  return { name, externalId, parent: params.get("parent") || null, returnTo };
}

/** Only an address on the vault's own domain, so that a link cannot send people to someone else's site. */
function readReturnAddress(value: string | null, vaultAddress: string): URL | null {
  if (!value || !URL.canParse(value)) {
    return null;
  }

  const url = new URL(value);
  const domain = Utils.getDomain(url.href);
  return url.protocol === "https:" && domain && domain === Utils.getDomain(vaultAddress)
    ? url
    : null;
}
