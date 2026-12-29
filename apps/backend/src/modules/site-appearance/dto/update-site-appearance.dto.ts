import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { IsSafeImageUrl } from '../../../common/validators/safe-image-url.validator';

export const SIDE_BACKGROUND_FITS = ['COVER', 'CONTAIN', 'REPEAT'] as const;
export type SideBackgroundFit = (typeof SIDE_BACKGROUND_FITS)[number];

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class UpdateSiteAppearanceDto {
  @ApiPropertyOptional({ description: 'Колір бічних смуг (#RRGGBB) або порожньо — колір теми' })
  @IsOptional()
  @Trim()
  @IsString()
  @Matches(/^$|^#[0-9A-Fa-f]{6}$/, { message: 'Колір має бути у форматі #RRGGBB' })
  sideBackgroundColor?: string;

  @ApiPropertyOptional({ description: 'Зображення бічних смуг (/uploads/... або https://); порожнє — прибрати' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(512)
  @IsSafeImageUrl()
  sideBackgroundImageUrl?: string;

  @ApiPropertyOptional({ enum: SIDE_BACKGROUND_FITS })
  @IsOptional()
  @IsIn(SIDE_BACKGROUND_FITS)
  sideBackgroundFit?: SideBackgroundFit;
}
