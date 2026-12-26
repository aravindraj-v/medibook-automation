import { test } from "../src/fixtures/index.ts";
import * as data from "../src/data/tc-mb-22-05.data.ts";
import * as texts from "../src/constants/tc-mb-22-05.ts";

test("TC-MB-22-05 Verify Complete is not offered for a Cancelled appointment", { tag: ["@regression"] }, async ({ api, pages, assertions, signedInAs }) => {
  await api.testControl.setClock(data.CLOCK_1);
  const patient = (await api.patients.create(data.newPatient())).data();
  const doctor = await api.doctors.firstActive();
  await api.doctors.leaves(doctor.id);
  const slot = await api.doctors.firstFreeSlot(doctor.id, data.DAY_1);
  const appointment = (await api.appointments.create(data.bookingFor(patient.id, doctor.id, slot.startTime))).data();
  // TODO(gap): setup line has no framework call: PATCH /appointments/<appointment id>/cancel {"reasonCode":"PATIENT_REQUESTED"}
  await api.testControl.setClock(slot.startTime);
  await signedInAs();

  await test.step("Step 1: Open the appointments list for the date of the appointment and find the row that shows patient A's generated full name and the start time S.", async () => {
    await pages.appointments.openDay(data.DAY_1);
    await assertions.assertText(pages.appointments.statusRef(data.fullNameOf(patient), slot.time), texts.STATUS_CANCELLED, "S1.E1: The row shows the status Cancelled");
  });

  await test.step("Step 2: Open the Actions menu of that row.", async () => {
    await pages.appointments.openActions(data.fullNameOf(patient), slot.time);
    await assertions.assertCount(pages.appointments.actionRef(texts.ROW_ACTIONS.COMPLETE), 0, "S2.E1: The Complete action is not offered in the Actions menu");
  });
});
