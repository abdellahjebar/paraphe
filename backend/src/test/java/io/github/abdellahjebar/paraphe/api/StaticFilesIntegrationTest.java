package io.github.abdellahjebar.paraphe.api;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.github.abdellahjebar.paraphe.support.ApiTestBase;
import org.junit.jupiter.api.Test;

/** How the files of the interface are served: kept long when fingerprinted, checked every time otherwise. */
class StaticFilesIntegrationTest extends ApiTestBase {

    @Test
    void aFingerprintedFileIsKeptForAYearAndNeverAskedAboutAgain() throws Exception {
        mvc.perform(get("/assets/probe-0123abcd.js"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=31536000")))
                .andExpect(header().string("Cache-Control", containsString("immutable")))
                .andExpect(header().string("Cache-Control", containsString("public")));
    }

    @Test
    void theEntryPageIsCheckedEveryTimeSoANewVersionIsNoticed() throws Exception {
        mvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-cache")))
                .andExpect(header().string("Cache-Control", not(containsString("immutable"))));
    }

    @Test
    void theThemeScriptIsReachableBecauseThePageLoadsItBeforeDrawing() throws Exception {
        // Not fingerprinted, so it must not be kept blindly either.
        mvc.perform(get("/theme-init.js"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-cache")));
    }

    @Test
    void everyPageOfTheInterfaceCarriesTheStrictPolicy() throws Exception {
        for (String path : new String[] {"/", "/connexion", "/mot-de-passe", "/projets", "/relecture/abc"}) {
            mvc.perform(get(path))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Content-Security-Policy", containsString("script-src 'self'")))
                    .andExpect(header().string("Content-Security-Policy", containsString("object-src 'none'")))
                    .andExpect(header().string("Content-Security-Policy", containsString("frame-ancestors 'none'")));
        }
    }

    @Test
    void theReviewersPageIsNeverStoredBecauseItsAddressHoldsTheToken() throws Exception {
        // Regression: a cache setting for the entry page once replaced this header.
        mvc.perform(get("/relecture/un-jeton-de-test"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")));
    }

    @Test
    void anApiClientAskingForAnUnknownAddressGetsAProblemNotAPage() throws Exception {
        mvc.perform(get("/une/adresse/inconnue").accept("application/json"))
                .andExpect(status().is4xxClientError())
                .andExpect(content().string(not(containsString("interface-shell"))));
    }

    @Test
    void aFileThatDoesNotExistIsNotFoundAndNotAnInterfacePage() throws Exception {
        mvc.perform(get("/assets/not-there.js")).andExpect(status().isNotFound());
    }
}
