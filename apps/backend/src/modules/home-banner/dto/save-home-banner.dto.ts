import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  BANNER_ALIGNS,
  BANNER_BACKGROUNDS,
  BANNER_BUTTON_STYLES,
  BANNER_DESIGN_LIMITS,
  BANNER_GAPS,
  BANNER_LAYOUTS,
  BANNER_OVERLAY_COLORS,
  BANNER_OVERLAY_DIRECTIONS,
  BANNER_PADDINGS,
  BANNER_TEXT_COLORS,
  BANNER_TITLE_SIZES,
  BANNER_VALIGNS,
} from '../home-banner.design';
import {
  COVER_POSITION_MAX,
  COVER_POSITION_MIN,
  COVER_SCALE_MAX,
  COVER_SCALE_MIN,
  CoverFocusDto,
} from '../../../common/dto/cover-focus.dto';
import { IsSafeImageUrl } from '../../../common/validators/safe-image-url.validator';
import { IsSafeLinkUrl } from '../../../common/validators/safe-link-url.validator';

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Кадр для телефона: ті самі межі, що й у CoverFocusDto. */
const FocusNumber = (min: number, max: number) =>
  applyDecorators(
    ApiPropertyOptional({ minimum: min, maximum: max }),
    IsOptional(),
    Type(() => Number),
    IsNumber({ allowNaN: false, allowInfinity: false }),
    Min(min),
    Max(max),
  );

const Choice = (values: readonly string[]) =>
  applyDecorators(ApiPropertyOptional({ enum: values }), IsOptional(), IsIn(values));

const Flag = () => applyDecorators(ApiPropertyOptional(), IsOptional(), IsBoolean());

const Whole = (min: number, max: number) =>
  applyDecorators(
    ApiPropertyOptional({ minimum: min, maximum: max }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(min),
    Max(max),
  );

/** Повний стан банера (PUT): пропущене або порожнє необов'язкове поле очищується. */
export class SaveHomeBannerDto extends CoverFocusDto {
  @ApiProperty({ description: 'Показувати банер на головній' })
  @IsBoolean()
  isActive!: boolean;

  @ApiPropertyOptional({ description: 'Шлях до зображення (/uploads/... або https://)' })
  @Trim()
  @IsOptional()
  @IsString()
  @IsSafeImageUrl()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Окреме зображення для телефона; порожнє — використовується imageUrl' })
  @Trim()
  @IsOptional()
  @IsString()
  @IsSafeImageUrl()
  mobileImageUrl?: string;

  @FocusNumber(COVER_POSITION_MIN, COVER_POSITION_MAX)
  mobileCoverPositionX?: number;

  @FocusNumber(COVER_POSITION_MIN, COVER_POSITION_MAX)
  mobileCoverPositionY?: number;

  @FocusNumber(COVER_SCALE_MIN, COVER_SCALE_MAX)
  mobileCoverScale?: number;

  @ApiPropertyOptional({ maxLength: 60 })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(60, { message: 'Бейдж: не більше 60 символів' })
  badge?: string;

  @ApiPropertyOptional({ maxLength: 120, description: "Обов'язковий, якщо банер активний" })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'Заголовок: не більше 120 символів' })
  title?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'Опис: не більше 300 символів' })
  description?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(40, { message: 'Текст кнопки: не більше 40 символів' })
  primaryButtonText?: string;

  @ApiPropertyOptional({ description: 'Внутрішній маршрут або http(s)-URL' })
  @Trim()
  @IsOptional()
  @IsString()
  @IsSafeLinkUrl()
  primaryButtonUrl?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(40, { message: 'Текст кнопки: не більше 40 символів' })
  secondaryButtonText?: string;

  @ApiPropertyOptional({ description: 'Внутрішній маршрут або http(s)-URL' })
  @Trim()
  @IsOptional()
  @IsString()
  @IsSafeLinkUrl()
  secondaryButtonUrl?: string;

  @Choice(BANNER_LAYOUTS) layout?: string;
  @Choice(BANNER_ALIGNS) textAlign?: string;
  @Choice(BANNER_ALIGNS) mobileTextAlign?: string;
  @Choice(BANNER_VALIGNS) verticalAlign?: string;
  @Whole(BANNER_DESIGN_LIMITS.textWidth.min, BANNER_DESIGN_LIMITS.textWidth.max) textWidth?: number;
  @Choice(BANNER_TITLE_SIZES) titleSize?: string;
  @Choice(BANNER_TITLE_SIZES) mobileTitleSize?: string;
  @Choice(BANNER_TEXT_COLORS) textColor?: string;
  @Choice(BANNER_GAPS) textGap?: string;
  @Choice(BANNER_PADDINGS) contentPadding?: string;
  @Whole(BANNER_DESIGN_LIMITS.desktopHeight.min, BANNER_DESIGN_LIMITS.desktopHeight.max) desktopHeight?: number;
  @Whole(BANNER_DESIGN_LIMITS.mobileHeight.min, BANNER_DESIGN_LIMITS.mobileHeight.max) mobileHeight?: number;
  @Flag() badgeVisible?: boolean;
  @Flag() titleVisible?: boolean;
  @Flag() descriptionVisible?: boolean;
  @Flag() overlayEnabled?: boolean;
  @Whole(BANNER_DESIGN_LIMITS.overlayOpacity.min, BANNER_DESIGN_LIMITS.overlayOpacity.max) overlayOpacity?: number;
  @Choice(BANNER_OVERLAY_DIRECTIONS) overlayDirection?: string;
  @Choice(BANNER_OVERLAY_COLORS) overlayColor?: string;
  @Choice(BANNER_BACKGROUNDS) backgroundColor?: string;
  @Flag() primaryButtonVisible?: boolean;
  @Flag() secondaryButtonVisible?: boolean;
  @Choice(BANNER_BUTTON_STYLES) primaryButtonStyle?: string;
  @Choice(BANNER_BUTTON_STYLES) secondaryButtonStyle?: string;
  @Whole(0, 1) primaryButtonOrder?: number;
  @Whole(0, 1) secondaryButtonOrder?: number;
  @Flag() primaryButtonNewTab?: boolean;
  @Flag() secondaryButtonNewTab?: boolean;
}
