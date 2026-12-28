import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database.module';

@Injectable()
export class AdministratorGuard implements CanActivate {
  constructor(private readonly db: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    if (!userId) throw new ForbiddenException('Administrator access required');

    const result = await this.db.withUser(userId, (client) => client.query(
      `SELECT 1
         FROM identity.user_roles ur
         JOIN identity.roles r ON r.id = ur.role_id
         JOIN identity.role_permissions rp ON rp.role_id = r.id
         JOIN identity.permissions p ON p.id = rp.permission_id
        WHERE ur.user_id = $1
          AND r.role_key = 'administrator'
          AND p.permission_key = 'publications.manage'
          AND (ur.expires_at IS NULL OR ur.expires_at > now())
        LIMIT 1`,
      [userId],
    ));

    if (!result.rowCount) {
      throw new ForbiddenException('This account is not authorised to administer PATHFINDER publications');
    }
    return true;
  }
}
