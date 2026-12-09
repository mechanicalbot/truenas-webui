import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ReactiveFormsModule } from '@angular/forms';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { TnChipInputHarness, TnFormFieldHarness, TnInputHarness } from '@truenas/ui-components';
import { provideTnFormFieldErrors } from 'app/core/providers/tn-form-field-errors.provider';
import {
  TelegramServiceComponent,
} from 'app/pages/system/alert-service/alert-service/alert-services/telegram-service/telegram-service.component';

describe('TelegramServiceComponent', () => {
  let spectator: Spectator<TelegramServiceComponent>;
  let loader: HarnessLoader;
  const createComponent = createComponentFactory({
    component: TelegramServiceComponent,
    imports: [
      ReactiveFormsModule,
    ],
    providers: [
      provideTnFormFieldErrors(),
    ],
  });

  const getInput = (name: string): Promise<TnInputHarness> => loader.getHarness(
    TnInputHarness.with({ selector: `[formControlName="${name}"]` }),
  );

  const getChips = (name: string): Promise<TnChipInputHarness> => loader.getHarness(
    TnChipInputHarness.with({ selector: `[formControlName="${name}"]` }),
  );

  beforeEach(() => {
    spectator = createComponent();
    loader = TestbedHarnessEnvironment.loader(spectator.fixture);
  });

  it('renders saved chat and topic destinations', async () => {
    spectator.component.setValues({
      bot_token: 'token1',
      chat_ids: [-1001234567890, -1009876543210, 123],
      chat_topics: { '-1001234567890': 42, '-1009876543210': 73 },
    });

    expect(await (await getInput('bot_token')).getValue()).toBe('token1');
    expect(await (await getChips('chat_ids')).getChips()).toEqual(['-1001234567890:42', '-1009876543210:73', '123']);
  });

  it('submits separate topic IDs for multiple chats and supports a chat without a topic', async () => {
    await (await getInput('bot_token')).setValue('token2');
    const chips = await getChips('chat_ids');
    await chips.addChip('-1001234567890:42');
    await chips.addChip('-1009876543210:73');
    await chips.addChip('123');

    expect(spectator.component.getSubmitAttributes()).toEqual({
      bot_token: 'token2',
      chat_ids: [-1001234567890, -1009876543210, 123],
      chat_topics: { '-1001234567890': 42, '-1009876543210': 73 },
    });
  });

  it('preserves existing destinations that only have chat IDs', async () => {
    spectator.component.setValues({ bot_token: 'token1', chat_ids: [123, -456] });
    expect(await (await getChips('chat_ids')).getChips()).toEqual(['123', '-456']);
    expect(spectator.component.getSubmitAttributes()).toEqual({
      bot_token: 'token1',
      chat_ids: [123, -456],
      chat_topics: {},
    });
  });

  it.each(['borked', '-123:0', '-123:1.5', '-123:-1'])('rejects invalid destination %s', async (value) => {
    await (await getChips('chat_ids')).addChip(value);
    const field = await loader.getHarness(TnFormFieldHarness.with({ label: 'List of chat IDs' }));
    expect(await field.hasError()).toBe(true);
  });

  it('rejects conflicting destinations for the same chat', async () => {
    const chips = await getChips('chat_ids');
    await chips.addChip('-123:42');
    await chips.addChip('-123:73');
    const field = await loader.getHarness(TnFormFieldHarness.with({ label: 'List of chat IDs' }));
    expect(await field.hasError()).toBe(true);
  });

  it('allows minus sign in front of Chat IDs', async () => {
    await (await getChips('chat_ids')).addChip('-12345');

    const field = await loader.getHarness(TnFormFieldHarness.with({ label: 'List of chat IDs' }));
    expect(await field.hasError()).toBe(false);
  });
});
