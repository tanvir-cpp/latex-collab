import { Trim } from '../../../common/decorators/normalize.decorator.js';
import { IsSafePath } from '../file-path.js';

export class CreateFileDto {
  @Trim()
  @IsSafePath()
  path: string;
}
