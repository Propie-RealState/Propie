import {
  PROPERTY_EVENT_TYPES,
  PROPERTY_STATUSES,
  type PropertyLifecycleStatus,
} from "../constants/property-status.constants";
import { insertPropertyEventRepository } from "../repositories/property-events.repository";
import { getPropertyByIdRepository } from "../repositories/property-read.repository";
import { updatePropertyStatusRepository } from "../repositories/property-write.repository";
import { assertIsPublisher } from "../utils/assert-is-publisher";
import {
  assertPropertyStatusTransition,
  PropertyStatusTransitionError,
} from "../utils/property-status-transitions";
import { PropertyDeletedError } from "../utils/assert-property-owner";
import { notifyPropertyActiveAgain } from "@/modules/notifications/services/notification-dispatch.service";
import {
  findPendingStatusSubscriptionUserIdsRepository,
  markStatusSubscriptionsNotifiedRepository,
} from "../repositories/property-status-subscriptions.repository";
import { runInBackground } from "@/lib/async/run-in-background";

type Input = {
  userId: string;
  propertyId: string;
  status: PropertyLifecycleStatus;
};

export async function updatePropertyStatusService(input: Input) {
  const property = await getPropertyByIdRepository(input.propertyId);

  if (!property) {
    throw new Error("Property not found");
  }

  if (property.deleted_at != null) {
    throw new PropertyDeletedError();
  }

  if (!property.published_at) {
    throw new Error("Property is not published");
  }

  await assertIsPublisher(input.userId, input.propertyId);

  const previousStatus = property.status as PropertyLifecycleStatus;

  if (previousStatus === input.status) {
    return property;
  }

  assertPropertyStatusTransition(previousStatus, input.status);

  const updated = await updatePropertyStatusRepository({
    propertyId: input.propertyId,
    status: input.status,
  });

  await insertPropertyEventRepository({
    propertyId: input.propertyId,
    actorId: input.userId,
    eventType: PROPERTY_EVENT_TYPES.STATUS_CHANGED,
    payload: {
      from: previousStatus,
      to: input.status,
    },
  });

  if (
    previousStatus === PROPERTY_STATUSES.PAUSED &&
    input.status === PROPERTY_STATUSES.ACTIVE
  ) {
    runInBackground("status:notify-active-again", async () => {
      const userIds = await findPendingStatusSubscriptionUserIdsRepository(
        input.propertyId,
      );

      if (userIds.length === 0) {
        return;
      }

      await notifyPropertyActiveAgain({
        propertyId: input.propertyId,
        userIds,
      });

      await markStatusSubscriptionsNotifiedRepository(input.propertyId);
    });
  }

  return updated;
}

export { PropertyStatusTransitionError };
