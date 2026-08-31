import { getUserPublicProfile } from "../../agents/services/agents.service";
import { getPropertyById } from "../../explore/services/property-details.service";
import type { Visit, VisitDisplayInfo } from "../types/visit.types";
import { formatUserName } from "./visit-ui";

function toVisitDisplayInfo(
  property: Awaited<ReturnType<typeof getPropertyById>> | null,
  client: Awaited<ReturnType<typeof getUserPublicProfile>> | null | undefined,
  agent: Awaited<ReturnType<typeof getUserPublicProfile>> | null | undefined,
): VisitDisplayInfo {
  return {
    propertyTitle: property?.title ?? "Propiedad",
    clientName: formatUserName(client?.first_name, client?.last_name),
    agentName: agent
      ? formatUserName(agent.first_name, agent.last_name)
      : null,
    ownerName: property?.ownerInfo
      ? formatUserName(
          property.ownerInfo.firstName,
          property.ownerInfo.lastName,
        )
      : null,
  };
}

/**
 * Enrich visit rows with property title / owner and client/agent names.
 * Uses explore + agents canonical lookups (not publish findPropertyById).
 */
export async function enrichVisits(
  visits: Visit[],
): Promise<Record<string, VisitDisplayInfo>> {
  const displayByVisitId: Record<string, VisitDisplayInfo> = {};
  const propertyCache = new Map<
    string,
    Awaited<ReturnType<typeof getPropertyById>> | null
  >();
  const userCache = new Map<
    string,
    Awaited<ReturnType<typeof getUserPublicProfile>>
  >();

  async function loadProperty(propertyId: string) {
    if (!propertyCache.has(propertyId)) {
      try {
        propertyCache.set(propertyId, await getPropertyById(propertyId));
      } catch {
        propertyCache.set(propertyId, null);
      }
    }

    return propertyCache.get(propertyId) ?? null;
  }

  async function loadUser(userId: string) {
    if (!userCache.has(userId)) {
      userCache.set(userId, await getUserPublicProfile(userId));
    }

    return userCache.get(userId);
  }

  await Promise.all(
    visits.map(async (visit) => {
      const [property, client, agent] = await Promise.all([
        loadProperty(visit.propertyId),
        loadUser(visit.clientId),
        visit.agentId ? loadUser(visit.agentId) : Promise.resolve(null),
      ]);

      displayByVisitId[visit.id] = toVisitDisplayInfo(
        property,
        client,
        agent,
      );
    }),
  );

  return displayByVisitId;
}

export async function enrichVisit(visit: Visit): Promise<VisitDisplayInfo> {
  const displayByVisitId = await enrichVisits([visit]);
  return (
    displayByVisitId[visit.id] ?? {
      propertyTitle: "Propiedad",
      clientName: "Cliente",
      agentName: null,
      ownerName: null,
    }
  );
}
