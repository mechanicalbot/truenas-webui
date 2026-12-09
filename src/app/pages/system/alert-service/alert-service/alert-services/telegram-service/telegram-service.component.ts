import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  AbstractControl, Validators, ReactiveFormsModule, NonNullableFormBuilder,
} from '@angular/forms';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { TnChipInputComponent, TnFormFieldComponent, TnInputComponent } from '@truenas/ui-components';
import { AlertServiceEdit } from 'app/interfaces/alert-service.interface';
import { IxValidatorsService } from 'app/modules/forms/ix-forms/services/ix-validators.service';
import { BaseAlertServiceForm } from 'app/pages/system/alert-service/alert-service/alert-services/base-alert-service-form';

@Component({
  selector: 'ix-telegram-service',
  templateUrl: './telegram-service.component.html',
  styleUrls: ['../alert-service-form.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TnFormFieldComponent,
    TnInputComponent,
    TnChipInputComponent,
    TranslateModule,
  ],
})
export class TelegramServiceComponent extends BaseAlertServiceForm {
  private formBuilder = inject(NonNullableFormBuilder);
  private validatorsService = inject(IxValidatorsService);
  private translate = inject(TranslateService);

  form = this.formBuilder.group({
    bot_token: ['', Validators.required],
    chat_ids: [[] as string[], [
      Validators.required,
      this.validatorsService.customValidator(
        (control) => this.validateDestinations(control),
        this.translate.instant('Enter a chat ID or chat_id:topic_id. Each chat can have one destination.'),
      ),
    ]],
  });

  override setValues(values: AlertServiceEdit['attributes']): void {
    const { bot_token: botToken, chat_ids: chatIds, chat_topics: chatTopics } = values ?? {};
    const topicMap = chatTopics && typeof chatTopics === 'object' && !Array.isArray(chatTopics)
      ? chatTopics
      : {};
    const destinations = Array.isArray(chatIds)
      ? chatIds.map((chatId) => {
          const topicId = topicMap[String(chatId)];
          return topicId === undefined ? String(chatId) : `${chatId}:${topicId}`;
        })
      : [];
    this.form.patchValue({
      bot_token: typeof botToken === 'string' ? botToken : '',
      chat_ids: destinations,
    });
  }

  override getSubmitAttributes(): AlertServiceEdit['attributes'] {
    const { bot_token: botToken, chat_ids: destinations } = this.form.getRawValue();
    const chatIds: number[] = [];
    const chatTopics: Record<string, number> = {};
    for (const destination of destinations) {
      const [chatId, topicId] = destination.split(':');
      chatIds.push(Number(chatId));
      if (topicId !== undefined) {
        chatTopics[String(Number(chatId))] = Number(topicId);
      }
    }
    return { bot_token: botToken, chat_ids: chatIds, chat_topics: chatTopics };
  }

  private validateDestinations(control: AbstractControl): boolean {
    const destinations = control.value as string[];
    const topics = new Map<number, number | undefined>();
    return destinations.every((destination) => {
      if (!/^-?\d+(?::[1-9]\d*)?$/.test(destination)) {
        return false;
      }
      const [chat, topic] = destination.split(':');
      const chatId = Number(chat);
      const topicId = topic === undefined ? undefined : Number(topic);
      if (!Number.isSafeInteger(chatId) || (topicId !== undefined && !Number.isSafeInteger(topicId))) {
        return false;
      }
      if (topics.has(chatId) && topics.get(chatId) !== topicId) {
        return false;
      }
      topics.set(chatId, topicId);
      return true;
    });
  }
}
