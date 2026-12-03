"""Tests of the licence gate: it must refuse what the policy refuses, otherwise it protects nothing."""
import json
import os
import tempfile
import unittest

import check_licenses


def bom(*components):
    return {"bomFormat": "CycloneDX", "components": list(components)}


def component(name, *licences):
    return {"name": name, "version": "1.0.0", "licenses": [{"license": {"id": licence}} for licence in licences]}


class LicenceGateTest(unittest.TestCase):
    def run_gate(self, document):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "bom.json")
            with open(path, "w", encoding="utf-8") as handle:
                json.dump(document, handle)
            return check_licenses.main([path])

    def test_permissive_licences_pass(self):
        self.assertEqual(0, self.run_gate(bom(component("a", "MIT"), component("b", "Apache-2.0"))))

    def test_strong_copyleft_is_refused(self):
        self.assertEqual(1, self.run_gate(bom(component("a", "GPL-3.0-only"))))
        self.assertEqual(1, self.run_gate(bom(component("a", "AGPL-3.0-only"))))

    def test_a_component_without_a_licence_is_refused(self):
        self.assertEqual(1, self.run_gate(bom({"name": "a", "version": "1"})))

    def test_an_unknown_licence_is_refused(self):
        self.assertEqual(1, self.run_gate(bom(component("a", "Some-Custom-Licence"))))

    def test_a_choice_passes_when_one_alternative_is_accepted(self):
        self.assertEqual(0, self.run_gate(bom(component("a", "EPL-2.0", "LGPL-2.1-only"))))
        self.assertEqual(0, self.run_gate(bom(component("a", "GPL-3.0-only", "MIT"))))

    def test_a_choice_of_refused_licences_is_refused(self):
        self.assertEqual(1, self.run_gate(bom(component("a", "GPL-3.0-only", "AGPL-3.0-only"))))

    def test_weak_copyleft_passes_but_is_reported(self):
        self.assertEqual(0, self.run_gate(bom(component("a", "MPL-2.0"))))

    def test_the_classpath_exception_is_not_mistaken_for_plain_gpl(self):
        self.assertEqual(0, self.run_gate(bom(component("a", "GPL-2.0-with-classpath-exception"))))

    def test_an_or_expression_is_read_as_a_choice(self):
        document = bom({"name": "a", "version": "1", "licenses": [{"expression": "MIT OR GPL-3.0-only"}]})
        self.assertEqual(0, self.run_gate(document))


if __name__ == "__main__":
    unittest.main()
