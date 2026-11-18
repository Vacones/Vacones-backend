import { transaction } from '../db.js';
import { RanchModel } from '../model/ranch.model.js';
import { MembershipModel } from '../model/membership.model.js';

export function createRanchWithOwner(userId, name, timezone) {
  return transaction(async client => {
    const ranch = await new RanchModel(client).create(name, timezone);
    await new MembershipModel(client).addOwner(ranch.id, userId);
    return ranch;
  });
}
