package io.github.abdellahjebar.paraphe.api;

import java.time.Duration;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * How the browser may keep the files of the interface.
 *
 * <p>Everything under {@code /assets/} has a name that contains a fingerprint of its content (the build adds
 * it), so a changed file has a new name: it can be kept for a year and never asked about again. The entry page
 * and the few files without a fingerprint are the exception: they must be checked every time, otherwise a new
 * version would not be noticed. Nothing is configured for them on purpose: Spring Security already sends
 * {@code no-cache, no-store} for anything that does not set its own policy, and the reviewer's page, whose
 * address holds a secret, needs exactly that. A setting here would replace it (found by testing the real jar).
 */
@Configuration
class StaticResourceConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }
}
